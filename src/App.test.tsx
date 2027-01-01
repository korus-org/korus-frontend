import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { API_BASE_URL } from '@/lib/api';

describe('App', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('초기 진입 시 로그인 화면을 React 컴포넌트로 렌더링한다', () => {
    render(<App />);
    expect(screen.getByRole('main', { name: 'KORUS 로그인' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '로그인' })).toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('로그인 후 홈 화면을 표시하고 좌측 상단 로고 클릭 시 홈으로 이동한다', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '로그인' }));
    expect(screen.getByRole('heading', { name: '주기 업무 캘린더' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '업무 메뉴' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: '규정 질의응답' }));
    expect(screen.getByRole('heading', { name: '어떤 규정을 확인할까요?' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'KORUS 홈으로 이동' }));
    expect(screen.getByRole('heading', { name: '주기 업무 캘린더' })).toBeInTheDocument();
  });

  it('로그인 후 카메라 테스트 화면으로 이동할 수 있다', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '로그인' }));
    const cameraLink = screen.getByRole('link', { name: '카메라 테스트' });
    expect(cameraLink).toHaveAttribute('href', '/camera-test');
    await user.click(cameraLink);

    expect(screen.getByRole('heading', { name: '카메라 테스트 (임시 저장)' })).toBeInTheDocument();
  });

  it('좌측 업무 메뉴를 접고 펼칠 수 있다', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '로그인' }));
    const toggleBtn = screen.getByRole('button', { name: '업무 메뉴 접고 펼치기' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
  });

  it('기본 API 주소가 설정되어 있다', () => {
    expect(API_BASE_URL).toBeTruthy();
  });
});
