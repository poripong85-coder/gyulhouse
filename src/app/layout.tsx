import type { Metadata } from "next";
import Link from "next/link";
import { QuestionBubble, Sprout } from "@/components/characters";
import { claimReferral } from "@/lib/visitor";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "질문상점",
  description: "궁금한 걸 올리면, 누군가는 그걸로 콘텐츠를 만들고 회사를 차린다",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // 초대 링크로 들어온 방문자면 초대한 사람에게 1명을 더한다
  await claimReferral();

  return (
    <html lang="ko">
      <body className="min-h-screen font-sans">
        <header className="bg-paper">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <Link href="/" className="flex items-center gap-2 text-lg font-medium tracking-tight">
              <QuestionBubble className="w-8" />
              질문상점
            </Link>
            <nav className="flex items-center gap-1 text-sm text-ink-soft sm:gap-2">
              <Link href="/" className="hidden rounded-full px-3 py-1.5 hover:bg-pastel-cream hover:text-ink sm:block">
                둘러보기
              </Link>
              <Link href="/insights" className="rounded-full px-3 py-1.5 hover:bg-pastel-cream hover:text-ink">
                빌더 인사이트
              </Link>
              <Link
                href="/ask"
                className="rounded-full bg-face px-4 py-2 font-medium text-paper-card hover:bg-ink"
              >
                질문하기
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 pb-10 pt-4 sm:px-5">{children}</main>

        <footer className="mt-20">
          <div className="mx-auto flex max-w-5xl items-end gap-3 px-4 pb-10 text-sm text-ink-faint sm:px-5">
            <Sprout className="w-7" />
            <p className="pb-1">질문상점 · MVP 단계라 결제 없이 제안만 기록됩니다.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
