import { useEffect, useRef, type MouseEvent } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { KorusLogo, StrokeIcon } from '@/components/Icons';
import { useDemoApp } from '@/context/demoAppContext';

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeNav =
    location.pathname === '/' ? 'home' : location.pathname === '/chat' ? 'chat' : '';
  const {
    dark,
    navOff,
    timeText,
    bellOpen,
    userOpen,
    notices,
    toggleTheme,
    toggleNav,
    toggleBell,
    toggleUser,
    extendSession,
    logout,
    goHome,
    goChat,
    say,
  } = useDemoApp();

  const topRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const bar = barRef.current;
    const top = topRef.current;
    if (!bar || !top) return;

    const syncHeight = () => {
      const h = Math.ceil(bar.getBoundingClientRect().height);
      if (h > 0) top.style.setProperty('--bar-h', `${h}px`);
    };

    syncHeight();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncHeight);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  const handleLink = (action: () => void) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    action();
  };

  const themeClass = dark ? 'dark' : 'light';
  const themeLabel = dark ? '라이트모드로 바꾸기' : '다크모드로 바꾸기';
  const rowClass = navOff ? 'k-row k-off' : 'k-row';

  return (
    <div className={`${themeClass} k-shell`}>
      <div className="k-top" ref={topRef}>
        <header className="k-bar" ref={barRef}>
          <button
            type="button"
            className="k-ib"
            aria-label="업무 메뉴 접고 펼치기"
            aria-expanded={!navOff}
            onClick={toggleNav}
          >
            <StrokeIcon d="M4 7h16M4 12h16M4 17h16" size={20} />
          </button>

          <a
            href="/"
            className="k-brand"
            aria-label="KORUS 홈으로 이동"
            onClick={handleLink(goHome)}
          >
            <KorusLogo size={34} style={{ flex: 'none' }} useThemeVar />
            <span
              style={{
                fontFamily: 'Montserrat, sans-serif',
                fontWeight: 600,
                fontSize: '21px',
                letterSpacing: '.06em',
                lineHeight: '1.1',
                color: 'var(--title)',
              }}
            >
              KORUS
            </span>
          </a>

          <div
            className="k-org"
            style={{ display: 'flex', alignItems: 'center', gap: '14px', marginLeft: '8px' }}
          >
            <span style={{ fontSize: '13px', color: 'var(--mute)' }}>
              KOLAS 인정 시험기관 · KT-0000 (예시)
            </span>
            <span
              style={{
                paddingLeft: '14px',
                borderLeft: '1px solid var(--line)',
                fontWeight: 600,
              }}
            >
              규정 AI 도우미
            </span>
          </div>

          <div
            style={{
              marginLeft: 'auto',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '4px 10px',
            }}
          >
            <button
              type="button"
              className="k-tm"
              title="누르면 30분으로 연장해요"
              onClick={extendSession}
            >
              <StrokeIcon d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v4l3 2" size={16} />
              남은 시간 {timeText}
            </button>

            <button type="button" className="k-ib" aria-label={themeLabel} onClick={toggleTheme}>
              {!dark ? (
                <StrokeIcon d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" size={20} />
              ) : (
                <StrokeIcon
                  d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"
                  size={20}
                />
              )}
            </button>

            <button
              type="button"
              className="k-ib"
              data-menu="1"
              aria-expanded={bellOpen}
              onClick={toggleBell}
              aria-label="알림 3개"
            >
              <StrokeIcon d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" size={20} />
              <span
                style={{
                  position: 'absolute',
                  right: '4px',
                  top: '3px',
                  minWidth: '18px',
                  height: '18px',
                  borderRadius: '9px',
                  background: 'var(--danger)',
                  color: '#fff',
                  fontSize: '12px',
                  fontWeight: 600,
                  lineHeight: '18px',
                }}
              >
                3
              </span>
            </button>

            <button
              type="button"
              data-menu="1"
              aria-expanded={userOpen}
              onClick={toggleUser}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                minHeight: '44px',
                padding: '0 4px',
                border: 0,
                background: 'transparent',
                fontSize: '14px',
                color: 'var(--ink)',
                cursor: 'pointer',
              }}
            >
              <strong style={{ fontWeight: 600 }}>user04</strong>
              <span
                style={{
                  padding: '2px 9px',
                  borderRadius: '8px',
                  background: 'var(--sel)',
                  color: 'var(--title)',
                  fontWeight: 600,
                  fontSize: '13px',
                }}
              >
                전담 자격 실무자
              </span>
              <StrokeIcon d="M6 9l6 6 6-6" size={16} />
            </button>
          </div>

          {bellOpen ? (
            <div className="k-pop" data-menu="1">
              <h3>공지</h3>
              {notices.map((item) => (
                <div className="k-nt" key={item.t}>
                  <strong>{item.t}</strong>
                  <span>{item.s}</span>
                </div>
              ))}
            </div>
          ) : null}

          {userOpen ? (
            <div className="k-pop" data-menu="1">
              <h3>user04 (시연 계정)</h3>
              <p>직위는 전담 자격 실무자예요. 서버에 저장된 값이라 화면에서 바꿀 수 없어요.</p>
              <button type="button" className="k-out" onClick={() => logout()}>
                로그아웃
              </button>
            </div>
          ) : null}
        </header>

        <div className={rowClass}>
          <nav className="k-nav" aria-label="업무 메뉴">
            <div className="k-nav-sticky">
              <h2>업무</h2>
              <a
                href="/"
                title="주기 업무 캘린더"
                aria-current={activeNav === 'home' ? 'page' : undefined}
                onClick={handleLink(goHome)}
              >
                <StrokeIcon d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8" />
                <span>주기 업무 캘린더</span>
              </a>
              <a
                href="/chat"
                title="규정 질의응답"
                aria-current={activeNav === 'chat' ? 'page' : undefined}
                onClick={handleLink(goChat)}
              >
                <StrokeIcon d="M4 5h16v11H9l-5 4z" />
                <span>규정 질의응답</span>
              </a>
              <a
                href="/camera-test"
                title="카메라 테스트"
                onClick={handleLink(() => navigate('/camera-test'))}
              >
                <StrokeIcon d="M4 7h3l2-2h6l2 2h3v12H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
                <span>카메라 테스트</span>
              </a>
              <a
                href="#docs"
                title="규정 문서"
                onClick={handleLink(() => say('이 화면은 아직 준비 중이에요'))}
              >
                <StrokeIcon d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6" />
                <span>규정 문서</span>
              </a>

              <h2>관리</h2>
              <a
                href="#roles"
                title="직위별 권한"
                onClick={handleLink(() => say('이 화면은 아직 준비 중이에요'))}
              >
                <StrokeIcon d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
                <span>직위별 권한</span>
              </a>
              <a
                href="#logs"
                title="사용 로그 (권한 없음)"
                onClick={handleLink(() => say('전담 자격 실무자는 볼 수 없는 메뉴예요'))}
              >
                <StrokeIcon d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
                <span>사용 로그</span>
                <i
                  className="k-lock"
                  role="img"
                  aria-label="권한 없음"
                  style={{ display: 'inline-flex' }}
                >
                  <StrokeIcon d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" size={16} />
                </i>
              </a>
              <a
                href="#admin"
                title="관리자 콘솔 (권한 없음)"
                onClick={handleLink(() => say('전담 자격 실무자는 볼 수 없는 메뉴예요'))}
              >
                <StrokeIcon d="M4 5h16v11H4zM8.5 20h7M12 16v4" />
                <span>관리자 콘솔</span>
                <i
                  className="k-lock"
                  role="img"
                  aria-label="권한 없음"
                  style={{ display: 'inline-flex' }}
                >
                  <StrokeIcon d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" size={16} />
                </i>
              </a>

              <h2>개인</h2>
              <a
                href="#settings"
                title="설정"
                onClick={handleLink(() => say('이 화면은 아직 준비 중이에요'))}
              >
                <StrokeIcon d="M4 8h9M17 8h3M15 6v4M4 16h3M11 16h9M9 14v4" />
                <span>설정</span>
              </a>

              <div className="k-foot">
                AI는 승인, 서명, 발행을 하지 않아요. 규정 문구와 문서번호, 기준값은 예시예요.
              </div>
            </div>
          </nav>

          <div className="k-main">
            <Outlet />
          </div>
        </div>

        <footer className="k-stat">
          <strong>
            <StrokeIcon d="M5 12l5 5 9-10" size={14} />
            서비스 정상
          </strong>
          <span>문서 관리번호 KAI-SYS-001 (예시)</span>
          <span>시스템 v2.0.0-demo</span>
          <span>기밀 등급: 내부용</span>
          <span>검색 색인 기준 2026-12-15</span>
        </footer>
      </div>
    </div>
  );
}
