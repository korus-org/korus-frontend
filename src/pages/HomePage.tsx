// 실제 화면을 완성할 때까지 public/demo.html의 시연 페이지를 보여 줍니다.
export function HomePage() {
  return (
    <main aria-label="KORUS">
      <iframe
        src="/demo.html"
        title="KORUS 규정 AI 도우미 시연"
        className="block h-dvh w-full border-0"
      />
    </main>
  );
}
