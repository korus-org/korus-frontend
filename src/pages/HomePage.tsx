import { Link } from 'react-router';

// 실제 화면을 완성할 때까지 public/demo.html의 시연 페이지를 보여 줍니다.
export function HomePage() {
  return (
    <main aria-label="KORUS" className="flex h-dvh flex-col bg-[#f5f8ff]">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#2456e0] text-xs font-bold text-white"
          >
            K
          </span>
          <span className="truncate text-xs font-semibold text-slate-700 sm:text-sm">
            KORUS 시연
          </span>
        </div>
        <Link
          to="/camera-test"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2456e0] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1d46b8] active:scale-[0.98]"
        >
          <span aria-hidden="true">📷</span>
          <span>카메라 테스트 (임시 저장)</span>
        </Link>
      </header>
      <iframe
        src="/demo.html"
        title="KORUS 규정 AI 도우미 시연"
        className="block min-h-0 w-full flex-1 border-0"
      />
    </main>
  );
}
