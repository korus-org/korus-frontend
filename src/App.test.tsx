import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '@/App';
import { API_BASE_URL } from '@/lib/api';

describe('App', () => {
  it('기본 홈 화면 랜드마크를 렌더링한다', () => {
    render(<App />);
    expect(screen.getByRole('main', { name: 'KORUS' })).toBeInTheDocument();
  });

  it('첫 화면에 시연 페이지를 표시한다', () => {
    render(<App />);
    expect(screen.getByTitle('KORUS 규정 AI 도우미 시연')).toHaveAttribute('src', '/demo.html');
  });

  it('기본 API 주소가 설정되어 있다', () => {
    expect(API_BASE_URL).toBeTruthy();
  });
});
