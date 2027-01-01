import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { DemoAppContext, type DemoAppContextValue } from '@/context/demoAppContext';
import { DEMO_NOTICES } from '@/data/demoCalendar';
import { refLabel, runDemoEngine, type ChatMessage } from '@/data/demoRegulations';

const DARK_STORAGE_KEY = 'korus-demo-dark';
const SESSION_SECONDS = 1800;

function readDarkPref(): boolean {
  try {
    return localStorage.getItem(DARK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDarkPref(dark: boolean): void {
  try {
    localStorage.setItem(DARK_STORAGE_KEY, dark ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

type PopoverMenu = '' | 'bell' | 'user';

const PAGE_TITLES: Record<string, string> = {
  '/login': 'KORUS 로그인',
  '/': 'KORUS 주기 업무 캘린더',
  '/chat': 'KORUS 규정 질의응답',
};

export function DemoAppProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [authenticated, setAuthenticated] = useState(false);
  const [dark, setDark] = useState<boolean>(readDarkPref);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(SESSION_SECONDS);
  const [navOff, setNavOff] = useState(false);
  const [menu, setMenu] = useState<PopoverMenu>('');
  const [toast, setToast] = useState('');

  const waitTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const say = useCallback((message: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  const resetSession = useCallback(() => {
    if (waitTimerRef.current !== null) {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
    setMsgs([]);
    setBusy(false);
    setLeft(SESSION_SECONDS);
    setMenu('');
  }, []);

  const logout = useCallback(
    (message = '로그아웃했어요') => {
      resetSession();
      setAuthenticated(false);
      navigate('/login');
      if (message) say(message);
    },
    [navigate, resetSession, say],
  );

  const login = useCallback(() => {
    setAuthenticated(true);
    setLeft(SESSION_SECONDS);
    setMenu('');
    navigate('/');
  }, [navigate]);

  const goHome = useCallback(() => {
    setMenu('');
    if (location.pathname !== '/') {
      navigate('/');
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname, navigate]);

  const goChat = useCallback(() => {
    setMenu('');
    if (location.pathname !== '/chat') {
      navigate('/chat');
    }
  }, [location.pathname, navigate]);

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      writeDarkPref(next);
      return next;
    });
  }, []);

  const toggleNav = useCallback(() => {
    setNavOff((prev) => !prev);
  }, []);

  const toggleBell = useCallback(() => {
    setMenu((prev) => (prev === 'bell' ? '' : 'bell'));
  }, []);

  const toggleUser = useCallback(() => {
    setMenu((prev) => (prev === 'user' ? '' : 'user'));
  }, []);

  const extendSession = useCallback(() => {
    setLeft(SESSION_SECONDS);
    say('사용 시간을 30분으로 연장했어요');
  }, [say]);

  const newChat = useCallback(() => {
    if (waitTimerRef.current !== null) {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
    setMsgs([]);
    setBusy(false);
  }, []);

  const ask = useCallback(
    (raw: string): boolean => {
      const q = String(raw).trim();
      if (!q || busy) return false;
      setBusy(true);
      setMsgs((prev) => [...prev, { q, wait: true }]);
      waitTimerRef.current = window.setTimeout(() => {
        const r = runDemoEngine(q, { role: '전담 자격 실무자', k: 'qw' });
        const head = (r.text.match(/^.*?요\.(?=\s|$)/) || [r.text])[0];
        const nextMsg: ChatMessage = {
          q,
          wait: false,
          tag: r.tag,
          text: r.text,
          head,
          rest: r.text.slice(head.length).trim(),
          why: /확정 필요|서버|LLM/.test(r.why || '') ? '' : r.why,
          flags: r.flags || [],
          refs: r.refs.map((k) => ({ k, t: refLabel(k) })),
        };
        setBusy(false);
        setMsgs((prev) => [...prev.slice(0, -1), nextMsg]);
      }, 1800);
      return true;
    },
    [busy],
  );

  // Update document title and scroll to top on route change
  useEffect(() => {
    const title = authenticated
      ? (PAGE_TITLES[location.pathname] ?? 'KORUS')
      : PAGE_TITLES['/login'];
    document.title = title;
    window.scrollTo(0, 0);
  }, [authenticated, location.pathname]);

  // Countdown session clock while logged in
  useEffect(() => {
    if (!authenticated) return;
    const id = window.setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          logout('시간이 지나 로그아웃했어요');
          return SESSION_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [authenticated, logout]);

  // Close popovers on outside click or Escape
  useEffect(() => {
    if (!menu) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest?.('[data-menu]')) setMenu('');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu('');
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menu]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (waitTimerRef.current !== null) window.clearTimeout(waitTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const timeText = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;

  const value = useMemo<DemoAppContextValue>(
    () => ({
      authenticated,
      dark,
      msgs,
      busy,
      timeText,
      navOff,
      bellOpen: menu === 'bell',
      userOpen: menu === 'user',
      notices: DEMO_NOTICES,
      toggleTheme,
      toggleNav,
      toggleBell,
      toggleUser,
      extendSession,
      login,
      logout,
      goHome,
      goChat,
      say,
      ask,
      newChat,
    }),
    [
      authenticated,
      dark,
      msgs,
      busy,
      timeText,
      navOff,
      menu,
      toggleTheme,
      toggleNav,
      toggleBell,
      toggleUser,
      extendSession,
      login,
      logout,
      goHome,
      goChat,
      say,
      ask,
      newChat,
    ],
  );

  return (
    <DemoAppContext.Provider value={value}>
      {children}
      {toast ? (
        <div className="toast" role="status" key={toast}>
          {toast}
        </div>
      ) : null}
    </DemoAppContext.Provider>
  );
}
