import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import { KorusLogo } from '@/components/Icons';
import { WaveCanvas } from '@/components/WaveCanvas';
import { useDemoApp } from '@/context/demoAppContext';

type FitStyle = CSSProperties & {
  '--kx'?: string;
  '--ky'?: string;
};

function computeFitStyle(): FitStyle {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const a = W / 1440;
  const b = H / 840;
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  const k = hi / lo < 1.22 ? hi : lo;
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 1440,
    height: 840,
    transformOrigin: '0 0',
    transform: `translate(${(W - 1440 * k) / 2}px, ${(H - 840 * k) / 2}px) scale(${k})`,
    '--kx': `${Math.max(0, (1440 - W / k) / 2)}px`,
    '--ky': `${Math.max(0, (840 - H / k) / 2)}px`,
  };
}

export function LoginPage() {
  const { dark, toggleTheme, login } = useDemoApp();
  const [fitStyle, setFitStyle] = useState<FitStyle>(() => computeFitStyle());

  useEffect(() => {
    const onResize = () => setFitStyle(computeFitStyle());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const themeLabel = dark ? '라이트모드로 바꾸기' : '다크모드로 바꾸기';
  const modeIcon = dark
    ? 'M12.2 9a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 0 1 6.4 0M9 1.5v1.6M9 14.9v1.6M1.5 9h1.6M14.9 9h1.6M3.7 3.7l1.1 1.1M13.2 13.2l1.1 1.1M3.7 14.3l1.1-1.1M13.2 4.8l1.1-1.1'
    : 'M15 10.8A6.5 6.5 0 0 1 7.2 3a6.5 6.5 0 1 0 7.8 7.8Z';

  const handleLogin = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    login();
  };

  return (
    <div
      className="fit"
      style={{
        background: dark
          ? '#0d1228 var(--w2) center / cover no-repeat'
          : '#dbe7ff var(--w1) center / cover no-repeat',
      }}
    >
      <div className="fitin" style={fitStyle}>
        <div className={`lg ${dark ? 'dark' : 'light'}`}>
          <div
            className="wave"
            style={{
              position: 'relative',
              width: '1440px',
              height: '840px',
              overflow: 'hidden',
              fontFamily:
                "Inter, 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
              fontSize: '16px',
              lineHeight: '1.5',
              wordBreak: 'keep-all',
              WebkitFontSmoothing: 'antialiased',
            }}
          >
            <WaveCanvas dark={dark} />

            <KorusLogo
              size={60}
              useThemeVar
              ariaLabel="KORUS"
              style={{ position: 'absolute', left: '53px', top: '29.5px' }}
            />

            <button
              type="button"
              aria-label={themeLabel}
              onClick={toggleTheme}
              style={{
                position: 'absolute',
                right: '24px',
                top: '24px',
                width: '40px',
                height: '40px',
                padding: 0,
                border: 0,
                borderRadius: '50%',
                background: 'var(--tb)',
                color: 'var(--tc)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <svg
                width={18}
                height={18}
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={modeIcon} />
              </svg>
            </button>

            <main
              aria-label="KORUS 로그인"
              style={{
                position: 'absolute',
                left: '166px',
                top: '181px',
                width: '1138px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <section style={{ width: '520px', marginTop: '-1.5px' }}>
                <ul
                  aria-label="질문과 답변 예시"
                  style={{
                    listStyle: 'none',
                    margin: '0 0 0 177px',
                    padding: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                  }}
                >
                  <li
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      boxSizing: 'border-box',
                      height: '33.5px',
                      marginTop: '0px',
                      padding: '0 12.5px 3px',
                      borderRadius: '12px 12px 12px 4px',
                      background: 'var(--b1)',
                      color: 'var(--c1)',
                      fontSize: '12.3px',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    시료는 얼마나 보관하나?
                  </li>
                  <li
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      boxSizing: 'border-box',
                      height: '35.5px',
                      marginTop: '11.5px',
                      padding: '0 13px 3px',
                      borderRadius: '12px 12px 12px 4px',
                      background: 'var(--b2)',
                      color: 'var(--c2)',
                      fontSize: '13.17px',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    SEM 합격 기준은?
                  </li>
                  <li
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      boxSizing: 'border-box',
                      height: '37px',
                      marginTop: '9px',
                      padding: '0 14px 3px',
                      borderRadius: '12px 12px 12px 4px',
                      background: 'var(--b3)',
                      color: 'var(--c3)',
                      fontSize: '14px',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    습도가 72 %인데 시험해도 되나?
                  </li>
                  <li
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      boxSizing: 'border-box',
                      height: '38px',
                      marginTop: '9px',
                      padding: '0 14px 3px',
                      borderRadius: '12px 12px 12px 4px',
                      background: 'var(--b4)',
                      color: 'var(--c4)',
                      fontSize: '14px',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                      boxShadow: 'var(--sh4)',
                    }}
                  >
                    시험하면 안 돼요. 기준은 70 % 이하예요.
                  </li>
                </ul>

                <p
                  className="word"
                  style={{
                    margin: '1.5px 0 0 -12px',
                    width: 'max-content',
                    fontFamily: 'Montserrat, sans-serif',
                    fontWeight: 600,
                    fontSize: '132px',
                    lineHeight: '160px',
                    letterSpacing: '10.8px',
                    fontKerning: 'none',
                  }}
                >
                  KORUS
                </p>
                <h1
                  style={{
                    margin: 0,
                    fontSize: '32.85px',
                    lineHeight: '44px',
                    fontWeight: 700,
                    color: 'var(--h1)',
                    textShadow: 'var(--h1sh)',
                  }}
                >
                  규정 AI 도우미
                </h1>
              </section>

              <section
                aria-labelledby="lt"
                style={{
                  boxSizing: 'border-box',
                  width: '432px',
                  padding: '32px 32px 27px',
                  borderRadius: '16px',
                  background: 'var(--card)',
                  boxShadow: 'var(--cardsh)',
                  backdropFilter: 'var(--blur)',
                  WebkitBackdropFilter: 'var(--blur)',
                }}
              >
                <h2
                  id="lt"
                  style={{
                    margin: 0,
                    fontSize: '22px',
                    lineHeight: '30px',
                    fontWeight: 700,
                    color: 'var(--h2)',
                  }}
                >
                  Login
                </h2>

                <label
                  htmlFor="u"
                  style={{
                    display: 'block',
                    width: 'max-content',
                    fontSize: '13px',
                    lineHeight: '18px',
                    fontWeight: 600,
                    color: 'var(--lab)',
                    marginTop: '19px',
                  }}
                >
                  계정
                </label>
                <div style={{ position: 'relative', marginTop: '8px', color: 'var(--note)' }}>
                  <select
                    id="u"
                    defaultValue="user04"
                    style={{
                      display: 'block',
                      boxSizing: 'border-box',
                      width: '100%',
                      height: '46px',
                      padding: '0 40px 0 14px',
                      border: '1px solid var(--fl)',
                      borderRadius: '10px',
                      background: 'var(--f)',
                      color: 'var(--fc)',
                      fontFamily: 'inherit',
                      fontSize: '15px',
                      fontWeight: 500,
                      outlineOffset: '2px',
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="user04">user04 · 시연 계정 4</option>
                  </select>
                  <svg
                    width={14}
                    height={14}
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      right: '15px',
                      top: '16px',
                      pointerEvents: 'none',
                    }}
                  >
                    <path d="M2.5 5 7 9.5 11.5 5" />
                  </svg>
                </div>

                <label
                  htmlFor="p"
                  style={{
                    display: 'block',
                    width: 'max-content',
                    fontSize: '13px',
                    lineHeight: '18px',
                    fontWeight: 600,
                    color: 'var(--lab)',
                    marginTop: '15px',
                  }}
                >
                  비밀번호
                </label>
                <input
                  id="p"
                  type="password"
                  value="password"
                  readOnly
                  autoComplete="off"
                  style={{
                    display: 'block',
                    boxSizing: 'border-box',
                    width: '100%',
                    height: '46px',
                    padding: '0 14px',
                    border: '1px solid var(--fl)',
                    borderRadius: '10px',
                    background: 'var(--f)',
                    color: 'var(--fc)',
                    fontFamily: 'inherit',
                    fontSize: '15px',
                    fontWeight: 500,
                    outlineOffset: '2px',
                    appearance: 'none',
                    WebkitAppearance: 'none',
                    marginTop: '9px',
                  }}
                />

                <label
                  htmlFor="r"
                  style={{
                    display: 'block',
                    width: 'max-content',
                    fontSize: '13px',
                    lineHeight: '18px',
                    fontWeight: 600,
                    color: 'var(--lab)',
                    marginTop: '15px',
                  }}
                >
                  직위 (서버 저장값)
                </label>
                <input
                  id="r"
                  value="전담 자격 실무자"
                  readOnly
                  style={{
                    display: 'block',
                    boxSizing: 'border-box',
                    width: '100%',
                    height: '46px',
                    padding: '0 14px',
                    border: '1px solid var(--fl)',
                    borderRadius: '10px',
                    background: 'var(--f)',
                    color: 'var(--fc)',
                    fontFamily: 'inherit',
                    fontSize: '15px',
                    fontWeight: 500,
                    outlineOffset: '2px',
                    appearance: 'none',
                    WebkitAppearance: 'none',
                    marginTop: '8px',
                  }}
                />

                <p
                  style={{
                    display: 'flex',
                    gap: '8px',
                    margin: '13.5px 0 0',
                    fontSize: '12.5px',
                    lineHeight: '18px',
                    color: 'var(--note)',
                  }}
                >
                  <svg
                    width={13}
                    height={13}
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    style={{ flex: 'none', marginTop: '4.5px' }}
                  >
                    <rect x="2.6" y="6.2" width="8.8" height="6.3" rx="1.3" />
                    <path d="M4.5 6V4.2a2.5 2.5 0 0 1 5 0V6" />
                  </svg>
                  <span>인가된 사용자만 접근할 수 있어요. 모든 접속과 질문은 기록돼요.</span>
                </p>

                <a
                  href="/"
                  role="button"
                  onClick={handleLogin}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '48px',
                    marginTop: '17.5px',
                    borderRadius: '9px',
                    background: 'var(--btn)',
                    color: '#fff',
                    fontSize: '16px',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  로그인
                </a>

                <p
                  style={{
                    margin: '14px 0 0',
                    textAlign: 'center',
                    fontSize: '12.5px',
                    lineHeight: '19px',
                    color: 'var(--foot)',
                  }}
                >
                  시연용이라 비밀번호는 확인하지 않아요.
                  <br />
                  기관, 계정, 인정번호는 모두 가상이에요.
                </p>
              </section>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
